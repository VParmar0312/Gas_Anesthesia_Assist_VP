/**
 * Mounted rows, blank samples and frame intervals while a long list is wheel-scrolled on the web export.
 *   node scripts/scroll-check.js <expo folder> <web export folder> [--throttle 4] [--lists flat,flash] [--win 3] [--json out.json]
 * Chromium, processor slowed through CDP (the method of scripts/perf-check.js). One run at a time.
 * NOT YET USABLE ON THE APP: it opens /spike/s13 and reads s13-* test ids, the page of a trial that is not in the app. The unit that needs
 * it (C6.1, C8.1 or C13.4) points it at the real list first.
 * Count mounted rows and time to the first row. The 95th-percentile frame interval says nothing: 16.7 to 16.8 ms in all 40 runs
 * while a list stalled or mounted 1,000 rows (ops/spikes/NATIVE.md, "Long lists").
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const expoDir = path.resolve(process.argv[2]);
const dist = path.resolve(process.argv[3]);
const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : dflt;
};
const throttle = Number(arg("throttle", "4"));
const jsonOut = arg("json", "");
// Builder's additions: --win N (FlatList windowSize, passed as &win=N), --lists flat,flash,flat,flash (order of runs).
const win = arg("win", "");
const lists = arg("lists", "flat,flash,flat,flash").split(",");
const extra = win ? `&win=${win}` : "";
const { chromium } = require(path.join(expoDir, "node_modules", "playwright"));

const types = { ".js": "application/javascript", ".html": "text/html", ".css": "text/css", ".png": "image/png", ".ttf": "font/ttf", ".json": "application/json" };
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!f.startsWith(dist)) f = path.join(dist, "index.html");
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    const h = f.endsWith("/") ? f + "index.html" : f + ".html";
    f = fs.existsSync(h) ? h : path.join(dist, "index.html");
  }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});

const pct = (sorted, q) => (sorted.length ? Math.round(sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] * 10) / 10 : null);
const rowsInDom = (page) => page.evaluate(() => document.querySelectorAll('[data-testid^="s13-row-"]').length);

async function run(browser, base, list, data, viewport) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  await page.goto(`${base}/spike/s13?list=${list}&data=${data}${extra}`);
  await page.waitForSelector('[data-testid="s13-ready"]', { timeout: 60000 });
  await page.waitForSelector('[data-testid^="s13-row-"]', { timeout: 60000 });
  await page.waitForTimeout(1500);
  const atRest = await rowsInDom(page);

  // W1: frame intervals in the page, and every 250 ms the mounted rows and whether a row or header is under the middle.
  await page.evaluate(() => {
    const w = window;
    w.__s13 = { intervals: [], samples: [], on: true };
    // Builder's addition: the scroller (the tallest scrollable div), so a list that stops advancing is seen.
    let sc = null;
    for (const e of document.querySelectorAll("div")) {
      const o = getComputedStyle(e).overflowY;
      if (e.scrollHeight > e.clientHeight + 50 && o !== "visible" && o !== "hidden" && (!sc || e.scrollHeight > sc.scrollHeight)) sc = e;
    }
    let last = performance.now();
    requestAnimationFrame(function loop(now) {
      if (w.__s13.on) w.__s13.intervals.push(now - last);
      last = now;
      requestAnimationFrame(loop);
    });
    w.__s13.timer = setInterval(() => {
      const el = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
      const hit = el && el.closest('[data-testid^="s13-row-"],[data-testid^="s13-head-"]');
      w.__s13.samples.push({ rows: document.querySelectorAll('[data-testid^="s13-row-"]').length, blank: !hit, top: sc ? Math.round(sc.scrollTop) : null, atEnd: sc ? sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2 : null });
    }, 250);
  });
  await page.mouse.move(viewport.width / 2, viewport.height / 2);
  const until = Date.now() + 10000;
  let wheelsDown = 0;
  while (Date.now() < until) {
    await page.mouse.wheel(0, 120);
    wheelsDown += 1;
    await page.waitForTimeout(16);
  }
  const back = Date.now() + 5000;
  while (Date.now() < back) {
    await page.mouse.wheel(0, -240);
    await page.waitForTimeout(16);
  }
  const got = await page.evaluate(() => {
    const w = window;
    w.__s13.on = false;
    clearInterval(w.__s13.timer);
    return { intervals: w.__s13.intervals, samples: w.__s13.samples };
  });
  const sorted = got.intervals.slice().sort((a, b) => a - b);
  const readout = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="s13-readout"]');
    return el ? el.textContent : "";
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });

  // W4 (FlashList #2522): push a screen, let the hidden list re-render (tick=1), count rows while hidden and after Back.
  await page.goto(`${base}/spike/s13?list=${list}&data=${data}&tick=1${extra}`);
  await page.waitForSelector('[data-testid^="s13-row-"]', { timeout: 60000 });
  await page.waitForTimeout(1000);
  const before = await rowsInDom(page);
  await page.click('[data-testid="s13-push"]');
  await page.waitForSelector('[data-testid="spike-blank"]', { timeout: 15000 }); // the pushed screen is really in front
  await page.waitForTimeout(4000);
  const hidden = await rowsInDom(page);
  await page.goBack();
  await page.waitForTimeout(2000);
  const after = await rowsInDom(page);

  // W5 (FlashList #2509): the data shrinks at 6 s and returns at 10 s while the list is scrolled down.
  await page.goto(`${base}/spike/s13?list=${list}&data=${data}&filter=1${extra}`);
  await page.waitForSelector('[data-testid^="s13-row-"]', { timeout: 60000 });
  await page.mouse.move(viewport.width / 2, viewport.height / 2);
  const end = Date.now() + 13000;
  while (Date.now() < end) {
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(50);
  }
  const alive = (await rowsInDom(page)) > 0;
  await ctx.close();
  return {
    list, data, win: win || "3", viewport: `${viewport.width}x${viewport.height}`, throttle,
    frames: sorted.length, p50: pct(sorted, 0.5), p95: pct(sorted, 0.95), max: pct(sorted, 1),
    rowsAtRest: atRest,
    maxRowsWhileScrolling: Math.max(0, ...got.samples.map((s) => s.rows)),
    blankSamples: got.samples.filter((s) => s.blank).length, samples: got.samples.length,
    hiddenCheck: { before, hidden, after },
    // Builder's additions: how far the list really went, and the page's own count of mounted rows.
    wheeledDownPx: wheelsDown * 120,
    furthestScrollTop: Math.max(0, ...got.samples.map((s) => s.top || 0)),
    samplesStuckAtEnd: got.samples.filter((s) => s.atEnd && s.top > 0).length,
    readoutMaxMountedRows: (() => { try { return JSON.parse(readout).maxMountedRows; } catch (e) { return null; } })(),
    filterCheck: { rowsShownAtEnd: alive },
    pageErrors: errors, readout,
  };
}

(async () => {
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const results = [];
  for (const viewport of [{ width: 375, height: 667 }, { width: 393, height: 852 }])
    for (const data of ["cases", "setups"])
      for (const list of lists) // each list twice, alternating (default)
        results.push(await run(browser, base, list, data, viewport));
  await browser.close();
  server.close();
  console.log("list | data | viewport | p50 ms | p95 ms | max ms | rows at rest | max rows | blank/samples | hidden before/hidden/after | filter alive | errors | wheeled px | furthest scrollTop | samples stuck at end | readout max rows | win");
  for (const r of results)
    console.log([r.list, r.data, r.viewport, r.p50, r.p95, r.max, r.rowsAtRest, r.maxRowsWhileScrolling, `${r.blankSamples}/${r.samples}`,
      `${r.hiddenCheck.before}/${r.hiddenCheck.hidden}/${r.hiddenCheck.after}`, r.filterCheck.rowsShownAtEnd, r.pageErrors.length, r.wheeledDownPx, r.furthestScrollTop, r.samplesStuckAtEnd, r.readoutMaxMountedRows, r.list === "flat" ? r.win : "-"].join(" | "));
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ throttle, win: win || "3", results }, null, 1));
})();
