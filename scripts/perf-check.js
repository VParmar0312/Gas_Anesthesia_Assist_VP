/**
 * B-42 (P-04): screen performance on the web export, measured the way ops/audits/2026-12-07-plugin-audit.md §2b did,
 * so B-37 to B-41 compare before and after numbers taken the same way. Synthetic cases only.
 *
 * Run from the repo root after `cd expo && npx expo export --platform web`:
 *   node scripts/perf-check.js expo/dist [--cases 0,300,1000,3000] [--throttle 4] [--json out.json]
 *
 * For each screen: time from navigation to the first content, DOM nodes, JS heap, and (Log) the time for one filter
 * change to render. Since U3.5 the Log runs with cases open the "Older log (n)" fold with one tap before the first row
 * and the filter, so their first-content time includes that tap. Chromium at 393x852, CPU throttled through CDP. Uses the Playwright the cloud image provides.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const PORT = require("./port-arg")(8098); // --port <n>, 0 = any free port
const args = process.argv.slice(2);
const dist = args[0];
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};
const caseCounts = opt("cases", "0,300,1000,3000").split(",").map(Number);
const throttle = Number(opt("throttle", "4"));
const jsonOut = opt("json", null);
if (!dist || !fs.existsSync(path.join(dist, "index.html"))) {
  console.error("usage: node scripts/perf-check.js expo/dist [--cases 0,300,1000] [--throttle 4] [--json out.json]");
  process.exit(2);
}

const TECHNIQUES = ["general", "spinal", "epidural", "sedation"];
const PROCEDURES = ["Lap chole", "TKA", "Cesarean", "Hernia repair", "Craniotomy", "CABG", "Tonsillectomy", "ORIF wrist"];
/** N synthetic case records in the stored shape (content/cases.ts isCases); no patient data. */
function syntheticCases(n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const month = `202${4 + (i % 3)}-${String((i % 12) + 1).padStart(2, "0")}`;
    out.push({
      id: `perf-${String(i).padStart(5, "0")}`,
      month,
      ageMonths: 12 * (18 + (i % 60)),
      asa: 1 + (i % 4),
      emergency: i % 9 === 0,
      procedure: `${PROCEDURES[i % PROCEDURES.length]} synthetic ${i}`,
      techniques: [TECHNIQUES[i % TECHNIQUES.length]],
      credits: [],
      note: "",
    });
  }
  return { version: 1, data: out };
}

const types = {
  ".js": "application/javascript",
  ".html": "text/html",
  ".css": "text/css",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ttf": "font/ttf",
  ".json": "application/json",
};
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    const h = f.endsWith("/") ? f + "index.html" : f + ".html";
    f = fs.existsSync(h) ? h : path.join(dist, "index.html");
  }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});

const settle = (page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0)))));
const stats = (page) =>
  page.evaluate(() => ({
    dom: document.getElementsByTagName("*").length,
    heapMB: performance.memory ? Math.round((performance.memory.usedJSHeapSize / 1048576) * 10) / 10 : null,
  }));

async function measure(browser, { name, route, cases, ready, filter }) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 } });
  if (cases !== undefined) {
    const payload = JSON.stringify(syntheticCases(cases));
    await ctx.addInitScript((p) => {
      if (!sessionStorage.getItem("perf-seeded")) {
        localStorage.setItem("gas:cases:v1", p);
        sessionStorage.setItem("perf-seeded", "1");
      }
    }, payload);
  }
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  const t0 = Date.now();
  await page.goto(`http://localhost:${server.address().port}${route}`, { waitUntil: "commit" });
  await ready(page);
  const firstMs = Date.now() - t0;
  await settle(page);
  const s = await stats(page);
  let filterMs = null;
  if (filter) {
    const box = page.getByLabel(filter.label).first();
    await box.waitFor();
    const t1 = Date.now();
    await box.fill(filter.text);
    await settle(page);
    filterMs = Date.now() - t1;
  }
  await ctx.close();
  return { name, route, cases: cases ?? null, firstMs, dom: s.dom, heapMB: s.heapMB, filterMs, errors: errors.length };
}

server.listen(PORT, async () => {
  const browser = await chromium.launch();
  const results = [];
  try {
    results.push(
      await measure(browser, {
        name: "Today",
        route: "/today",
        ready: (p) => p.waitForFunction(() => document.body.innerText.trim().length > 50, null, { timeout: 120000 }),
      }),
    );
    for (const n of caseCounts)
      results.push(
        await measure(browser, {
          name: "Log",
          route: "/log",
          cases: n,
          // U3.5 (S-007): the v1 history sits behind the "Older log (n)" fold, closed on arrival, so with cases the
          // first content is the fold opened by one tap and its first row drawn (B-38 measures that since U3.5; the
          // numbers before U3.5 timed an open list).
          ready: async (p) => {
            if (n === 0)
              return p.waitForFunction(() => document.body.innerText.trim().length > 50, null, { timeout: 120000 });
            const fold = p.getByText(/^Older log \(\d+\)$/).first();
            await fold.waitFor({ timeout: 120000 });
            await fold.click();
            await p.getByText(/synthetic \d+/).first().waitFor({ timeout: 120000 });
          },
          filter: n > 0 ? { label: "Filter by month, procedure or technique", text: "spinal" } : null,
        }),
      );
    results.push(
      await measure(browser, {
        name: "Plan",
        route: "/plan",
        // U4.1 (S-085): Plan no longer embeds the Library list, so its text is short; it is drawn when its last row is.
        // S-342: checked on every frame; a locator's waitFor retries up to 500 ms apart, which read 621 ms as 990.
        ready: (p) => p.waitForFunction(() => document.body.innerText.includes("Find a procedure"), null, { timeout: 120000 }),
      }),
    );
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`CPU throttle ${throttle}x, 393x852, synthetic cases`);
  console.log("screen | cases | first content ms | DOM nodes | JS heap MB | one filter change ms | page errors");
  for (const r of results)
    console.log(
      [r.name, r.cases ?? "—", r.firstMs, r.dom, r.heapMB ?? "—", r.filterMs ?? "—", r.errors].join(" | "),
    );
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ throttle, results }, null, 1));
});
