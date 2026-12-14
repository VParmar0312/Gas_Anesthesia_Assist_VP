#!/usr/bin/env node
// S-008 (03 §5 rule 2): a Quick section opened on one block page is open on another block page and after a reload;
// closing it closes it on every block page; a topic page (another type) keeps its own state.
// Usage: node scripts/section-state-check.js expo/dist (exits 1 on a failure).
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const dist = path.resolve(process.argv[2] || "expo/dist");
const server = http.createServer((q, r) => { let f = path.join(dist, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { const h = f + ".html"; f = fs.existsSync(h) ? h : path.join(dist, "index.html"); } r.setHeader("content-type", { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(r); });
server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce" })).newPage();
  const out = [];
  const go = async (r) => { await page.goto(base + r, { waitUntil: "networkidle" }); await page.waitForTimeout(1300); };
  const needle = () => page.getByRole("button", { name: /^Needle/ }).first();
  const expanded = async () => (await needle().getAttribute("aria-expanded")) === "true";
  await go("/library/block-interscalene");
  out.push(["Needle starts closed", (await needle().count()) === 1 && !(await expanded())]);
  await needle().click(); await page.waitForTimeout(500);
  out.push(["tap opens it", await expanded()]);
  await go("/library/block-supraclavicular");
  out.push(["another block page opens on it", await expanded()]);
  await page.reload({ waitUntil: "networkidle" }); await page.waitForTimeout(1300);
  out.push(["still open after a reload", await expanded()]);
  // A topic page (another type) keeps its own state, and opening there leaves the block pages as they were.
  await go("/library/pocus");
  const lung = page.getByRole("button", { name: /^Lung/ }).first();
  out.push(["a topic page keeps its own state", (await lung.count()) === 1 && (await lung.getAttribute("aria-expanded")) !== "true"]);
  await lung.click(); await page.waitForTimeout(500);
  await go("/library/block-interscalene");
  out.push(["blocks unchanged by the topic page", await expanded()]);
  await go("/library/block-infraclavicular");
  await needle().click(); await page.waitForTimeout(500);
  await go("/library/block-interscalene");
  out.push(["closing on one closes it on the type", !(await expanded())]);
  await browser.close(); server.close();
  for (const [k, v] of out) console.log(v ? "OK  " : "FAIL", k);
  process.exit(out.every(([, v]) => v) ? 0 : 1);
});
