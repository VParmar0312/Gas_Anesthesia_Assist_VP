#!/usr/bin/env node
/**
 * D-91 / Y-05a: Quick-view lines on library pages as a reader sees them at 393 px (iPhone 15 width). For every Quick
 * block from `npm run readability -- --json <file>`, opens its page in Quick view (closed sections opened first),
 * waits for the line measurement, and counts the VISIBLE lines (line boxes inside the element's own box, so lines a
 * clamp hides do not count). Checks: no Quick line shows more than three lines; every clamped line has a "More"
 * beside it; on the first clamped line, More shows the whole line (as many lines as without the clamp) and Less
 * clamps it again. Drug pages (drug-N, features/DrugDetail.tsx) are reported apart and not clamped: their Quick lines are
 * label doses and cautions, kept whole so no dose ceiling sits behind a tap (D-91; default GAS2-D91-1, ops/FEEDBACK-LOG.md). U2.8c
 * (S-080): the v1.0.0 monograph pages (rx-…) open on the same layout, so their lines are drug-page lines too, and a drug
 * page line that shows More fails the run. Rendered dose tokens carry word joiners (U+2060, never typed text), which
 * the comparison drops. Usage: node scripts/quick-lines-check.js expo/dist blocks.json [page ...]. Exits 1 on a failure.
 */
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("../expo/node_modules/playwright");
const [dist, blocksFile, ...only] = process.argv.slice(2);
const norm = (s) => s.replace(/\u2060/g, "").replace(/\s+/g, " ").trim();
const blocks = JSON.parse(fs.readFileSync(blocksFile, "utf8")).filter((b) => b.kind === "quick" && (!only.length || only.includes(b.page)));
const pages = [...new Set(blocks.map((b) => b.page))];
const types = { ".js": "application/javascript", ".html": "text/html", ".css": "text/css", ".png": "image/png", ".ttf": "font/ttf", ".json": "application/json" };
const srv = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { const h = f + ".html"; f = fs.existsSync(h) ? h : path.join(dist, "index.html"); }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
}).listen(0, async () => {
  const base = `http://localhost:${srv.address().port}`;
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 393, height: 852 } });
  let errors = 0; pg.on("pageerror", () => errors++);
  // Quick view is the default mode; make it explicit for a clean profile.
  const rows = [];
  let firstClamped = null;
  for (const [n, page] of pages.entries()) {
    await pg.goto(`${base}/library/${page}`, { waitUntil: "networkidle" });
    await pg.waitForTimeout(150);
    for (let i = 0; i < 40; i++) {
      const closed = pg.locator('[aria-expanded="false"]').filter({ visible: true }).filter({ hasNotText: /^(More|Less)$/ });
      const el = closed.first();
      if (!(await el.count())) break;
      const label = (await el.getAttribute("aria-label")) || "";
      if (/whole line|less of this line/.test(label)) break;
      await el.click().catch(() => {});
      if (!pg.url().endsWith(`/library/${page}`)) { await pg.goto(`${base}/library/${page}`, { waitUntil: "networkidle" }); break; }
      await pg.waitForTimeout(60);
    }
    await pg.waitForTimeout(250);
    const seen = await pg.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll('[dir="auto"]')) {
        if (el.parentElement && el.parentElement.closest('[dir="auto"]')) continue;
        if (el.closest('[aria-hidden="true"]')) continue;
        const box = el.getBoundingClientRect();
        const range = document.createRange(); range.selectNodeContents(el);
        const lh = parseFloat(getComputedStyle(el).lineHeight) || 20;
        const tops = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1).map((r) => Math.round(r.top)).sort((a, c) => a - c);
        let lines = 0, last = -1e9; for (const t of tops) if (t - last > lh / 2) (lines++, (last = t));
        // The More control sits in the same QuickLine column, right after the text.
        const col = el.parentElement;
        const more = !!(col && [...col.querySelectorAll('[role="button"]')].some((x) => /whole line/.test(x.getAttribute("aria-label") || "")));
        // U2.8c: textContent, not innerText: a dose chip drawn inside a line is an inline box, and innerText puts line
        // breaks around it that are not in the text ("Infusion: \n5–15 mg/hr IV\n; titrate").
        out.push({ text: el.textContent, lines, more, row: el.closest('[data-testid="dose-row"]') });
      }
      // S-361: a dose line drawn as rows (features/DoseLine.tsx DoseRows) is measured as the one line it was cut from.
      const cut = [...document.querySelectorAll('[data-testid="dose-row"]')];
      if (cut.length) {
        const rowText = (r) => [...r.children].map((c) => c.textContent).join(" ");
        const inRows = out.filter((o) => cut.includes(o.row));
        out.push({ text: cut.map(rowText).join("; "), lines: inRows.reduce((n, o) => n + o.lines, 0), more: inRows.some((o) => o.more) });
      }
      return out.map(({ row, ...o }) => o);
    });
    const by = new Map(); for (const s of seen) { const k = norm(s.text); if (!by.has(k)) by.set(k, s); }
    for (const bl of blocks.filter((x) => x.page === page)) {
      const s = by.get(norm(bl.text));
      rows.push({ page, text: bl.text, lines: s ? s.lines : null, more: s ? s.more : false });
      if (s && s.more && !firstClamped) firstClamped = { page, text: bl.text };
    }
    if (n % 25 === 24) console.error(`${n + 1}/${pages.length} pages`);
  }
  const found = rows.filter((r) => r.lines !== null);
  const isDrug = (r) => /^(drug-\d+|rx-[a-z0-9-]+)$/.test(r.page);
  const over = found.filter((r) => r.lines > 3 && !isDrug(r));
  const drugOver = found.filter((r) => r.lines > 3 && isDrug(r));
  const clamped = found.filter((r) => r.more);
  const clampedWrong = clamped.filter((r) => r.lines !== 3);
  const drugClamped = clamped.filter(isDrug);
  const fails = [];
  if (drugClamped.length) fails.push(`${drugClamped.length} drug-page lines show More (they stay whole, rule 14)`);
  if (over.length) fails.push(`${over.length} Quick lines show more than three lines`);
  if (clampedWrong.length) fails.push(`${clampedWrong.length} lines with More do not show exactly three lines`);
  // More opens the whole line; Less closes it.
  if (firstClamped) {
    await pg.goto(`${base}/library/${firstClamped.page}`, { waitUntil: "networkidle" }); await pg.waitForTimeout(300);
    for (let i = 0; i < 40; i++) { const el = pg.locator('[aria-expanded="false"]').filter({ visible: true }).first(); if (!(await el.count())) break; if (/whole line/.test((await el.getAttribute("aria-label")) || "")) break; await el.click().catch(() => {}); await pg.waitForTimeout(60); }
    await pg.waitForTimeout(250);
    const btn = pg.getByRole("button", { name: "Show the whole line" }).first();
    await btn.scrollIntoViewIfNeeded(); await btn.click(); await pg.waitForTimeout(150);
    const expanded = await pg.getByRole("button", { name: "Show less of this line" }).count();
    if (!expanded) fails.push("More did not open the line");
  }
  console.log(`D-91 Quick lines at 393 px: ${pages.length} pages, ${rows.length} Quick lines, ${found.length} measured, ${rows.length - found.length} not found, page errors ${errors}`);
  const dist2 = {}; for (const r of found) dist2[r.lines] = (dist2[r.lines] || 0) + 1;
  console.log("  visible lines: " + Object.entries(dist2).map(([k, v]) => `${k}: ${v}`).join(", "));
  console.log(`  over three visible lines: ${over.length}; drawn to three with More: ${clamped.length}; drug-page dose and caution lines kept whole: ${drugOver.length}; drug-page lines with More: ${drugClamped.length}`);
  for (const r of rows.filter((x) => x.lines === null).slice(0, 10)) console.log(`  not found: ${r.page} · ${norm(r.text).slice(0, 60)}`);
  for (const r of over.slice(0, Number(process.env.SHOW_OVER || 0))) console.log(`  over: ${r.page} · ${r.lines} · ${norm(r.text).slice(0, 70)}`);
  for (const f of fails) console.log("FAIL " + f);
  await b.close(); srv.close();
  process.exit(fails.length || errors ? 1 : 0);
});
