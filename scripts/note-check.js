#!/usr/bin/env node
// S-008: the note is a header icon. On a block page: no full-width "Add a note", the icon opens the editor, a saved
// note shows on the page and the icon then reads "Edit note"; the block image comes before the View choice.
// Usage: node scripts/note-check.js expo/dist (exits 1 on a failure). Synthetic note text only.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const dist = path.resolve(process.argv[2] || "expo/dist");
const server = http.createServer((q, r) => { let f = path.join(dist, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { const h = f + ".html"; f = fs.existsSync(h) ? h : path.join(dist, "index.html"); } r.setHeader("content-type", { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(r); });
server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce" })).newPage();
  const out = [];
  await page.goto(base + "/library/block-pecs-serratus", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const icon = page.getByRole("button", { name: "Add a note", exact: true });
  out.push(["one Add a note control", await icon.count() === 1]);
  const box = await icon.boundingBox();
  out.push(["it sits in the top row", !!box && box.y < 70 && box.width >= 44 && box.height >= 44]);
  const pos = await page.evaluate(() => {
    const img = [...document.querySelectorAll("img")].find((i) => i.getBoundingClientRect().width > 100);
    const view = [...document.querySelectorAll("div[dir=auto]")].find((d) => d.innerText.trim() === "View");
    return { img: img ? img.getBoundingClientRect().top : null, view: view ? view.getBoundingClientRect().top : null };
  });
  out.push(["image before the View choice", pos.img !== null && pos.view !== null && pos.img < pos.view]);
  await icon.click(); await page.waitForTimeout(500);
  const field = page.getByRole("textbox").first();
  out.push(["icon opens the editor", await field.count() === 1]);
  out.push(["focus moves into the note field", await page.evaluate(() => document.activeElement && document.activeElement.tagName === "TEXTAREA")]);
  await field.fill("Synthetic note: ask about the 20 mL syringe");
  await page.getByRole("button", { name: "Save note" }).click(); await page.waitForTimeout(800);
  out.push(["saved note shows", await page.getByText("Synthetic note: ask about the 20 mL syringe").count() === 1]);
  out.push(["icon now reads Edit note", await page.getByRole("button", { name: "Edit note", exact: true }).count() === 2]);
  for (const [k, v] of out) console.log(v ? "OK  " : "FAIL", k);
  await browser.close(); server.close(); process.exit(out.every(([, v]) => v) ? 0 : 1);
});
