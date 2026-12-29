/**
 * B-42 (P-04): screen performance on the web export, measured the way ops/audits/2026-12-07-plugin-audit.md §2b did,
 * so B-37 to B-41 compare before and after numbers taken the same way. Synthetic cases only.
 *
 * Run from the repo root after `cd expo && npx expo export --platform web`:
 *   node scripts/perf-check.js expo/dist [--cases 0,300,1000,3000] [--throttle 4] [--json out.json]
 *
 *   node scripts/perf-check.js expo/dist --store records        S-347, ADR-007 section 12: the Log with 1,000 log entries
 * and receipts, and with 200 cases that have a page, an entry and a receipt; 7 openings each, the median and the spread.
 * `--store old` measures a build from before the move the same way. The first opening, which moves the cases, is timed
 * apart; the first content is "Logged (n)". It fails when the cases are not where the option says (the marker), so an old
 * number is never called new.
 *
 * For each screen: time from navigation to the first content, DOM nodes, JS heap, and (Log) the time for one filter
 * change to render. Since U3.5 the Log runs with cases open the "Older log (n)" fold with one tap before the first row
 * and the filter, so their first-content time includes that tap. T-C3.2: "case page" is /case/{id} of one synthetic case with
 * 40 checklist items in 8 sections, 9 of them ticked, stored as the app stores it now (one record), so no move of cases is timed;
 * its first content is the last item of the open section, which its loading shape never draws. Chromium at 393x852, CPU throttled through CDP. Uses the Playwright the cloud image provides.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const storage = require("./case-storage");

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
const store = opt("store", null); // where the Gas 2.0 cases are: "old" or "records"
if (store && !["old", "records"].includes(store)) throw Error(`--store is old or records, not ${store}`);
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

/** N logged Gas 2.0 cases in the four old stores, as {key: text}; the first `pages` of them have a page of 24 items. */
function syntheticPhone(n, pages) {
  const at = "2026-12-01T12:00:00.000Z";
  const label = (i) => `G-${String(i).padStart(5, "0")}`;
  const row = (i) => ({
    kind: "procedure", caseId: label(i), date: `202${4 + (i % 3)}-${String((i % 11) + 1).padStart(2, "0")}-${String((i % 28) + 1).padStart(2, "0")}`,
    yearInProgram: 1 + (i % 3), ageBand: "12 to <65 years", site: "Main OR", attending: "Attending A", asa: 2, emergency: false,
    anesthesia: ["General"], lifeThreatening: "None", difficultAirway: "None", airwayTechniques: [], vascularAccess: [], monitoring: [],
    procedure: `${PROCEDURES[i % PROCEDURES.length]} synthetic ${i}`,
  });
  const page = (i) => ({
    id: `perf-${i}`, createdAt: at, updatedAt: at, setupIds: [], draft: row(i), status: "ready", loggedAt: at, history: [],
    checklist: Array.from({ length: 24 }, (_, k) => ({ text: `Synthetic checklist item ${k} of case ${i}`, done: k % 2 === 0, from: "setup", phase: "Before induction" })),
  });
  const all = Array.from({ length: n }, (_, i) => i);
  const map = {};
  const phone = storage.seed(map);
  phone.write("log", all.map(row));
  phone.write("pages", all.slice(0, pages).map(page));
  phone.write("filing", Object.fromEntries(all.map((i) => [label(i),
    { status: "filed", acgmeCaseNumber: `P-${i}`, filedAt: at, mapVersion: 1, fingerprint: "00000000" }])));
  return map;
}

/** A phone that holds one case, {key: text}: 8 sections of 5 items, the first ticked through and the second begun. */
const CASE_ID = "perf-case";
const CASE_SECTIONS = ["preop", "room", "airway", "drugs", "lines", "conduct", "watch", "postop"];
const caseItem = (section, n) => `Synthetic ${section} item ${n}`;
function syntheticCasePage() {
  const at = "2026-12-01T12:00:00.000Z";
  const map = { [storage.KEYS.marker]: JSON.stringify({ version: 1, state: "done" }) };
  storage.seed(map).write("pages", [{
    id: CASE_ID, createdAt: at, updatedAt: at, setupIds: [], status: "ready", history: [],
    draft: {
      kind: "procedure", caseId: "G-PERF2", date: "2026-12-01", yearInProgram: 2, ageBand: "12 to <65 years", site: "Main OR",
      attending: "Attending A", asa: 2, emergency: false, anesthesia: ["General"], lifeThreatening: "None", difficultAirway: "None",
      airwayTechniques: [], vascularAccess: [], monitoring: [], procedure: "Synthetic hernia repair",
    },
    checklist: CASE_SECTIONS.flatMap((section, s) => [1, 2, 3, 4, 5].map((n) => ({
      text: caseItem(section, n), done: s === 0 || (s === 1 && n <= 2) || (s > 5 && n === 1), from: "setup", phase: "Before induction", section,
    }))),
  }]);
  return map;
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

async function measure(browser, { name, route, cases, seed, ready, filter }) {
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
  if (seed)
    await ctx.addInitScript((map) => {
      if (sessionStorage.getItem("perf-seeded")) return;
      for (const [k, v] of Object.entries(map)) localStorage.setItem(k, v);
      sessionStorage.setItem("perf-seeded", "1");
    }, seed);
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

/** Seven openings of the Log on a phone that holds these cases, after the opening that may move them. */
async function measureStore(browser, n, pages) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 } });
  const url = `http://localhost:${server.address().port}`;
  const blank = await ctx.newPage();
  await blank.route("**/seed", (r) => r.fulfill({ contentType: "text/html", body: "" }));
  await blank.goto(`${url}/seed`); // the origin's storage, without the app
  await blank.evaluate((m) => Object.entries(m).forEach(([k, v]) => localStorage.setItem(k, v)), syntheticPhone(n, pages));
  await blank.close();
  const times = [];
  for (let run = 0; run < 8; run++) {
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
    const t0 = Date.now();
    await page.goto(`${url}/log`, { waitUntil: "commit" });
    await page.waitForFunction((n) => document.body.innerText.includes(`Logged (${n})`), n, { timeout: 120000 });
    times.push(Date.now() - t0);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    await storage.waitFor(page, (s, want) => s.source() === want, store, { timeout: 60000 }).catch(() => {
      throw Error(`the cases are not in the ${store} store: nothing recorded`);
    });
    const have = [(await storage.read(page, "log")).length, (await storage.read(page, "pages")).length];
    if (have[0] !== n || have[1] !== pages) throw Error(`${have} cases and pages, not ${n} and ${pages}`);
    await page.close();
  }
  await ctx.close();
  const [first, ...rest] = times;
  const sorted = [...rest].sort((a, b) => a - b);
  return { store, cases: n, pages, firstOpeningMs: first, runs: rest, medianMs: sorted[3], spreadMs: sorted[6] - sorted[0] };
}

server.listen(PORT, async () => {
  const browser = await chromium.launch();
  if (store) {
    try {
      const results = [await measureStore(browser, 1000, 0), await measureStore(browser, 200, 200)];
      console.log(`Log, ${store} store, CPU throttle ${throttle}x, 393x852, synthetic cases`);
      for (const r of results)
        console.log(`${r.cases} entries, ${r.pages} pages: median ${r.medianMs} ms, spread ${r.spreadMs} ms (${r.runs.join(", ")}); first opening ${r.firstOpeningMs} ms`);
      if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ throttle, results }, null, 1));
    } catch (e) {
      console.error(e.message);
      process.exitCode = 1;
    }
    await browser.close();
    server.close();
    return;
  }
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
    results.push(
      await measure(browser, {
        name: "case page",
        route: `/case/${CASE_ID}`,
        seed: syntheticCasePage(),
        ready: (p) => p.waitForFunction((text) => document.body.innerText.includes(text), caseItem("room", 5), { timeout: 120000 }),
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
