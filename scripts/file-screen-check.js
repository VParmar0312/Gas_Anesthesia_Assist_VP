#!/usr/bin/env node
// S-058: a screen check for expo/app/file/[id].tsx, which had none (the filing logic is covered by the e2e suite on the
// mock ACGME pages). The web export has no native web view, so this checks the paths a browser can reach: a case
// logged from the Log tab opens its filing screen from "File now on ACGME", the screen says filing needs the iPhone
// app and lists the case's own values to copy (site, attending, the case id), and an id that is not saved says so.
// Usage: node scripts/file-screen-check.js expo/dist (exits 1 on a failure). Synthetic site and attending only.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const dist = path.resolve(process.argv[2] || "expo/dist");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".ttf": "font/ttf", ".png": "image/png" };
const server = http.createServer((q, r) => { let f = path.join(dist, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { const h = f + ".html"; f = fs.existsSync(h) ? h : path.join(dist, "index.html"); } r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(r); });
server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: "reduce" })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  const out = [];
  const go = async (r) => { await page.goto(base + r, { waitUntil: "networkidle" }); await page.waitForTimeout(500); };
  const text = () => page.evaluate(() => document.body.innerText);
  const tap = async (name) => {
    const el = ["button", "tab", "link"].map((role) => page.getByRole(role, { name, exact: true }))
      .concat([page.getByLabel(name, { exact: true }), page.getByText(name, { exact: true })])
      .reduce((a, b) => a.or(b)).filter({ visible: true }).first();
    await el.waitFor({ state: "visible", timeout: 8000 });
    await el.click(); await page.waitForTimeout(400);
  };
  try {
    // A clean phone: put away the welcome sample, then log one complete case from a template.
    await go("/today");
    const notNow = page.getByText("Not now", { exact: true }).filter({ visible: true }).first();
    if (await notNow.waitFor({ timeout: 5000 }).then(() => true, () => false)) await notNow.click();
    await tap("Log"); await tap("Labor epidural");
    await page.getByLabel("Site (as on your ACGME list)", { exact: true }).first().fill("Main OR");
    await page.getByLabel("Attending (as on your ACGME list)", { exact: true }).first().fill("Attending A");
    await tap("Save case");
    const saved = (await text()).match(/Saved (G-[A-Z0-9]+)/);
    out.push(["a complete case is saved from the Log tab", !!saved]);
    const id = saved && saved[1];

    await tap("File now on ACGME");
    await page.waitForTimeout(800);
    out.push(["File now on ACGME opens this case's filing screen", page.url().endsWith(`/file/${id}`)]);
    const screen = await text();
    out.push(["the screen is titled File to ACGME", /File to ACGME/.test(screen)]);
    out.push(["it names the case", screen.includes(id)]);
    out.push(["without the iPhone app it says so", /Filing inside Gas needs the iPhone app/.test(screen)]);
    out.push(["it lists this case's values to copy", /Main OR/.test(screen) && /Attending A/.test(screen)]);
    out.push(["no Submit control without the iPhone app (D-13)", await page.getByRole("button", { name: /^Submit/ }).filter({ visible: true }).count() === 0]);

    await go("/file/G-NOTSAVED");
    out.push(["an id that is not saved says so", /This case is no longer saved\./.test(await text())]);
    out.push(["no page errors", errors.length === 0]);
  } catch (e) {
    out.push([`script stopped: ${String(e.message || e).slice(0, 100)}`, false]);
  }
  for (const [k, v] of out) console.log(v ? "OK  " : "FAIL", k);
  if (errors.length) console.log("page errors:", errors.join(" | "));
  await browser.close(); server.close(); process.exit(out.every(([, v]) => v) ? 0 : 1);
});
