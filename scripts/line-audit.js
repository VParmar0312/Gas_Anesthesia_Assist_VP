/**
 * Y-05 / W-14: lines per Tool-view block at phone width. Serves a web export with an SPA fallback, opens each library
 * page in Quick view in Playwright Chromium at 393x852 (iPhone 15 width), finds each block's text element and counts
 * its rendered lines (distinct line boxes of its text). Blocks come from `npm run readability -- --json <file>`.
 * Run from the repo root after `npx expo export --platform web`:
 *   node scripts/line-audit.js expo/dist blocks.json out.json [page ...]
 * Prints the distribution of lines per block and the blocks over 2 lines; writes every measurement to out.json.
 * Closed sections are opened before measuring (S-032); blocks still not found are listed (first 20).
 * Measuring only; nothing in the app changes.
 */
const http = require("http"),
  fs = require("fs"),
  path = require("path");
const { chromium } = require("playwright");

const PORT = require("./port-arg")(8098); // --port <n>, 0 = any free port
const [dist, blocksFile, outFile, ...only] = process.argv.slice(2);
const blocks = JSON.parse(fs.readFileSync(blocksFile, "utf8"));
const norm = (s) => s.replace(/\s+/g, " ").trim();
const pages = [...new Set(blocks.map((b) => b.page))].filter(
  (p) => !only.length || only.includes(p),
);
const types = {
  ".js": "application/javascript",
  ".html": "text/html",
  ".css": "text/css",
  ".png": "image/png",
  ".ttf": "font/ttf",
  ".json": "application/json",
};
const srv = http
  .createServer((q, r) => {
    let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      const h = f.endsWith("/") ? f + "index.html" : f + ".html";
      f = fs.existsSync(h) ? h : path.join(dist, "index.html");
    }
    r.setHeader(
      "content-type",
      types[path.extname(f)] || "application/octet-stream",
    );
    fs.createReadStream(f).pipe(r);
  })
  .listen(PORT, async () => {
    const b = await chromium.launch();
    const pg = await b.newPage({ viewport: { width: 393, height: 852 } });
    const rows = [];
    let errors = 0;
    const opened = { clicks: 0, failed: 0, navigated: 0 };
    pg.on("pageerror", () => errors++);
    for (const [n, page] of pages.entries()) {
      await pg.goto(`http://localhost:${srv.address().port}/library/${page}`, {
        waitUntil: "networkidle",
      });
      await pg.waitForTimeout(150);
      // S-032: Quick sections after the first start closed (S-008 unit 6), so their lines are not drawn. Open every
      // closed section first: this audit measures line wrapping, not what is open by default.
      for (let pass = 0; pass < 3; pass++) {
        const closed = await pg.$$('[aria-expanded="false"]');
        if (!closed.length) break;
        for (const el of closed) {
          await el.click({ timeout: 1000 }).catch(() => opened.failed++);
          // review of 08c215f: a control that navigates is not a section; go back and count it
          if (!pg.url().endsWith(`/library/${page}`)) {
            opened.navigated++;
            await pg.goto(`http://localhost:${srv.address().port}/library/${page}`, { waitUntil: "networkidle" });
            break;
          }
        }
        opened.clicks += closed.length;
        await pg.waitForTimeout(100);
      }
      // Every outermost text element (React Native Web draws <Text> as an element with dir="auto"): its text and lines.
      const seen = await pg.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll('[dir="auto"]')) {
          if (el.parentElement && el.parentElement.closest('[dir="auto"]'))
            continue;
          const range = document.createRange();
          range.selectNodeContents(el);
          const tops = new Set();
          for (const r of range.getClientRects())
            if (r.width > 0 && r.height > 0) tops.add(Math.round(r.top));
          // Rects of nested inline parts share a line box; merge tops closer than half a line.
          const sorted = [...tops].sort((a, b) => a - b);
          let lines = 0,
            last = -1e9;
          const lh = parseFloat(getComputedStyle(el).lineHeight) || 20;
          for (const t of sorted) if (t - last > lh / 2) (lines++, (last = t));
          out.push({ text: el.innerText, lines });
        }
        return out;
      });
      const byText = new Map();
      for (const s of seen) {
        const k = s.text.replace(/\s+/g, " ").trim();
        if (!byText.has(k)) byText.set(k, s.lines);
      }
      for (const bl of blocks.filter((x) => x.page === page))
        rows.push({
          ...bl,
          lines: byText.has(norm(bl.text)) ? byText.get(norm(bl.text)) : null,
        });
      if (n % 50 === 49) console.error(`${n + 1}/${pages.length} pages`);
    }
    await b.close();
    srv.close();
    fs.writeFileSync(outFile, JSON.stringify(rows));
    const found = rows.filter((r) => r.lines !== null);
    const dist2 = {};
    for (const r of found) dist2[r.lines] = (dist2[r.lines] || 0) + 1;
    console.log(
      `Y-05 lines per Tool-view block at 393 px: ${pages.length} pages, ${rows.length} blocks, ${found.length} measured, ${rows.length - found.length} not found on screen, page errors ${errors}`,
    );
    console.log(
      "  lines: " +
        Object.entries(dist2)
          .map(([k, v]) => `${k}: ${v}`)
          .join(", "),
    );
    console.log(`  closed sections opened before measuring: ${opened.clicks} (${opened.failed} could not be clicked, ${opened.navigated} left the page and were undone)`);
    const missing = rows.filter((r) => r.lines === null);
    for (const r of missing.slice(0, 20))
      console.log(`  not found: ${r.page} · ${r.kind} · ${r.label} · ${norm(r.text).slice(0, 60)}`);
    const over = found.filter((r) => r.lines > 2);
    const kinds = {};
    for (const r of over) kinds[r.kind] = (kinds[r.kind] || 0) + 1;
    console.log(
      `  over 2 lines: ${over.length} on ${new Set(over.map((r) => r.page)).size} pages (${Object.entries(
        kinds,
      )
        .map(([k, v]) => `${k} ${v}`)
        .join(", ")})`,
    );
  });
